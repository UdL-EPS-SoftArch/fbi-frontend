Feature: Registration
  In order to use the student features
  As a visitor
  I want to create an account and be told to verify my email

  Scenario: A visitor registers and is asked to verify the email
    When I visit "/register"
    And I fill in the registration as a new student
    And I submit the registration form
    Then I should see "Check your email to verify your account"
    And the registration request should only have carried the username, email, password and terms

  Scenario Outline: An existing account offers ways to get back in
    When I visit "/register"
    And I fill in the registration with <duplicate>
    And I submit the registration form
    Then I should see "Choose another username or email, or access your existing account."
    And the link "Log in" should lead to "/login"
    And the link "Recover password" should lead to "/forgot-password"
    And I should not see "Check your email to verify your account"

    Examples:
      | duplicate                                         |
      | the username "demo" and a new email               |
      | a new username and the email "demo@sample.app"    |

  Scenario Outline: A conflict identifying a field is shown next to that field
    Given the backend answers registration with conflict message "<message>"
    When I visit "/register"
    And I fill in the registration as a new student
    And I submit the registration form
    Then I should see "<message>" next to the "<field>" field
    And the link "Log in" should lead to "/login"
    And the link "Recover password" should lead to "/forgot-password"

    Examples:
      | message                           | field    |
      | This public name is already taken | username |
      | This email cannot be used         | email    |

  Scenario: A conflict without a reason is shown as a form error
    Given the backend answers registration with conflict message ""
    When I visit "/register"
    And I fill in the registration as a new student
    And I submit the registration form
    Then I should see the alert "This username or email is already in use."
    And the link "Log in" should lead to "/login"
    And the link "Recover password" should lead to "/forgot-password"

  Scenario Outline: A password that breaks a rule says which one and is not sent
    When I visit "/register"
    And I fill in the registration as a new student with the password "<password>" and the confirmation "<confirmation>"
    And I submit the registration form
    Then I should see "<message>" next to the "<field>" field
    And no registration request should have been sent

    Examples:
      | password   | confirmation | message                            | field        |
      | short      | short        | Use at least 8 characters          | password     |
      | validpass1 | otherpass1   | The passwords do not match         | confirmation |
      | aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa | aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa | This password is too long | password |

  Scenario: The terms must be accepted
    When I visit "/register"
    And I fill in the registration as a new student without accepting the terms
    And I submit the registration form
    Then I should see "Accept the Terms of Use and Privacy Policy to register" next to the "acceptTerms" field
    And no registration request should have been sent

  Scenario: Too many registrations show a countdown and block the button
    Given the backend rate limits "POST" "/users" for 3 seconds
    When I visit "/register"
    And I fill in the registration as a new student
    And I submit the registration form
    Then I should see the alert "Too many requests, please try again in"
    And the "Register" button should be disabled
    And the "Register" button should become enabled

  Scenario: The old registration address leads to the new one
    When I visit "/users/register"
    Then I should be on "/register"
