Feature: Application shell, navigation and session restore
  In order to move around the platform and stay logged in
  As a platform user
  I want a consistent layout with navigation that matches my role

  Scenario: A visitor sees the public navigation and the footer
    When I open the main page
    Then the main navigation should show:
      | Home | Subjects | Catalog | Leaderboards |
    And the main navigation should not show:
      | My tests | History | Badges | Profile | Administration |
    And the footer should show:
      | How It Works | Ranking criteria | Terms of Use | Privacy Policy | Report a Problem |

  Scenario: A student sees the student links but not the administration link
    Given I open the login page
    When I enter "demo" and "password"
    Then I should see the user page for "demo"
    And the main navigation should show:
      | Home | Subjects | Catalog | Leaderboards | My tests | History | Badges | Profile |
    And the main navigation should not show:
      | Administration |

  Scenario: An administrator also sees the administration link
    Given I open the login page
    When I enter "admin" and "password"
    Then I should see the user page for "admin"
    And the main navigation should show:
      | Home | Subjects | Catalog | Leaderboards | My tests | History | Profile | Administration |
    And the main navigation should not show:
      | Badges |

  Scenario: The session is restored when the page is reloaded
    Given I open the login page
    When I enter "demo" and "password"
    Then I should see the user page for "demo"
    When I reload the page
    Then I should be logged in as "demo"
    And the main navigation should show:
      | My tests | History | Profile |

  Scenario: Rejected stored credentials are cleared and I am shown as a visitor
    Given I have stored the credentials "nobody" and "wrong"
    When I open the main page
    Then I should be shown as a visitor
    And the stored credentials should be cleared

  Scenario: On a phone the navigation collapses into a menu reachable by keyboard
    Given I use a phone screen
    When I open the main page
    Then the main navigation should be collapsed
    When I open the menu with the keyboard
    Then the main navigation should show:
      | Home | Subjects | Catalog | Leaderboards |
    When I press Escape
    Then the main navigation should be collapsed
    And the menu button should have the focus
