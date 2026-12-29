Feature: Edit my profile
  In order to keep my information up to date
  As a logged-in user
  I want to edit the profile fields I am allowed to change

  Scenario: A visitor is sent to the login page
    When I visit "/me/edit"
    Then I should be on "/login?returnTo=%2Fme%2Fedit"

  @restores-profile
  Scenario: Saved changes are shown and only editable fields are sent
    Given I am logged in as a student
    And I watch the profile requests
    When I visit "/me/edit"
    And I save the profile with the full name "Demo Student" and the bio "I practise every day."
    Then I should see "Profile updated"
    And the profile request only contained editable fields
    When I visit "/me/edit"
    Then the "Full name" field should contain "Demo Student"
    And the "Bio" field should contain "I practise every day."

  Scenario: A username already in use shows the backend error
    Given I am logged in as a student
    When I visit "/me/edit"
    And I change the username to "admin"
    Then I should see "This public name is already taken, please choose another one" next to the "username" field

  @restores-profile
  Scenario: Changing the username keeps me logged in
    Given I am logged in as a student
    When I visit "/me/edit"
    And I change the username to "demo-renamed"
    Then I should see "Profile updated"
    When I visit "/me/edit"
    Then the "Username" field should contain "demo-renamed"

  Scenario Outline: A wrong avatar is refused before uploading
    Given I am logged in as a student
    And I watch the profile requests
    When I visit "/me/edit"
    And I choose the avatar "<file>"
    Then I should see "<message>"
    And no profile request was sent

    Examples:
      | file         | message                         |
      | animation.gif| Use a JPG, PNG or WebP image    |
      | huge.png     | The image must be at most 2 MB  |
